import React, { useMemo, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, LayersControl, ZoomControl } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { portfolioCustomers } from '../../data/customerPortfolio';
import { formatEuro } from '../../data/enterpriseData';
import '../../styles/enterprise-map.css';

const regionCenters = {
  Lombardia: { city: 'Milano', lat: 45.4642, lng: 9.19 },
  Veneto: { city: 'Padova', lat: 45.4064, lng: 11.8768 },
  'Emilia Romagna': { city: 'Bologna', lat: 44.4949, lng: 11.3426 },
  Piemonte: { city: 'Alessandria', lat: 44.9125, lng: 8.615 },
  Lazio: { city: 'Roma', lat: 41.9028, lng: 12.4964 },
  Basilicata: { city: 'Potenza', lat: 40.6404, lng: 15.8056 },
  Marche: { city: 'Ancona', lat: 43.6158, lng: 13.5189 },
  Abruzzo: { city: 'Chieti', lat: 42.351, lng: 14.1674 },
  Umbria: { city: 'Perugia', lat: 43.1107, lng: 12.3908 },
  Sicilia: { city: 'Catania', lat: 37.5079, lng: 15.083 },
  Campania: { city: 'Napoli', lat: 40.8518, lng: 14.2681 },
  Puglia: { city: 'Bari', lat: 41.1171, lng: 16.8719 },
  Toscana: { city: 'Firenze', lat: 43.7696, lng: 11.2558 },
  Liguria: { city: 'Genova', lat: 44.4056, lng: 8.9463 },
  Friuli: { city: 'Udine', lat: 46.0711, lng: 13.2346 }
};

const fallbackRegions = [
  'Lombardia', 'Veneto', 'Emilia Romagna', 'Piemonte', 'Lazio',
  'Campania', 'Puglia', 'Toscana', 'Liguria', 'Sicilia',
  'Marche', 'Abruzzo', 'Umbria', 'Basilicata', 'Friuli'
];

function riskValue(customer) {
  const score = Number(customer.score || 68);
  const overdueRatio = Number(customer.overdue || 0) / Math.max(1, Number(customer.exposure || 0));
  const stateRisk = customer.state === 'Bloccato' ? 26 : customer.state === 'Sospeso' ? 14 : 0;
  return Math.max(8, Math.min(96, Math.round((100 - score) * 0.72 + overdueRatio * 85 + stateRisk + Number(customer.churn || 0) * 0.18)));
}

function statusLabel(customer) {
  if (customer.state === 'Bloccato') return 'Bloccato';
  if (customer.state === 'Sospeso') return 'Da monitorare';
  return 'Sano';
}

function riskToneFromCustomer(customer) {
  if (customer.state === 'Bloccato') return 'high';
  if (customer.state === 'Sospeso' || riskValue(customer) >= 50) return 'medium';
  return 'low';
}

function markerColor(customer) {
  if (customer.state === 'Bloccato') return '#FF3B30';
  if (customer.state === 'Sospeso') return '#FF8A00';
  if (Number(customer.score || 0) >= 80) return '#35D06F';
  return '#00A3FF';
}

function heatColor(customer) {
  const value = Number(customer.overdue || 0) + Number(customer.expectedLoss || 0);
  if (customer.state === 'Bloccato' || value > 250000) return '#FF3B30';
  if (customer.state === 'Sospeso' || value > 85000) return '#FF8A00';
  return '#00A3FF';
}

function exposureRadius(customer, selectedId) {
  if (selectedId === customer.id) return 17;
  const exposure = Number(customer.exposure || 0);
  return Math.max(8, Math.min(18, 7 + Math.sqrt(exposure) / 520));
}

function toGeoItem(customer, index) {
  const region = customer.region || fallbackRegions[index % fallbackRegions.length];
  const center = regionCenters[region] || regionCenters.Lombardia;
  const angle = (index * 137.508) * Math.PI / 180;
  const ring = 0.12 + ((index % 7) * 0.055);
  const jitterLat = Math.sin(angle) * ring;
  const jitterLng = Math.cos(angle) * ring * 1.35;
  return {
    ...customer,
    region,
    city: center.city,
    lat: center.lat + jitterLat,
    lng: center.lng + jitterLng,
    internalRisk: riskValue(customer),
    paydex: Math.max(20, Math.min(95, Math.round((customer.score || 68) - (customer.dso || 60) / 8 + 10))),
    cashFlowAtRisk: Number(customer.overdue || 0) + Math.round(Number(customer.dueSoon || 0) * 0.28),
    alerts: [customer.statusReason || 'Monitoraggio ordinario', customer.action || 'Nessuna azione urgente']
  };
}

function buildRegionClusters(items) {
  return Object.values(items.reduce((acc, item) => {
    if (!acc[item.region]) acc[item.region] = { region: item.region, count: 0, exposure: 0, overdue: 0, revenue: 0, risk: 0 };
    acc[item.region].count += 1;
    acc[item.region].exposure += Number(item.exposure || 0);
    acc[item.region].overdue += Number(item.overdue || 0);
    acc[item.region].revenue += Number(item.revenue || 0);
    acc[item.region].risk += item.internalRisk;
    return acc;
  }, {})).map(item => ({ ...item, avgRisk: Math.round(item.risk / Math.max(1, item.count)) })).sort((a, b) => b.count - a.count);
}

function TooltipContent({ item }) {
  return <div className="v51-map-tooltip-content">
    <b>{item.name}</b>
    <span>{item.segment} · {item.city} · {item.region}</span>
    <span>Esposizione: {formatEuro(item.exposure)} · Fido: {formatEuro(item.creditLimit)}</span>
    <span>Fatturato: {formatEuro(item.revenue)} · Scaduto: {formatEuro(item.overdue)}</span>
    <span>Rating {item.rating || 'N/D'} · Score {item.score || 68}/100 · {statusLabel(item)}</span>
  </div>;
}

export default function EnterpriseGeoMap() {
  const geoData = useMemo(() => portfolioCustomers.map(toGeoItem), []);
  const [selectedId, setSelectedId] = useState(geoData[0]?.id);
  const [layer, setLayer] = useState('all');
  const selected = geoData.find(item => item.id === selectedId) || geoData[0];

  const filtered = useMemo(() => geoData.filter(item => {
    if (layer === 'all') return true;
    if (layer === 'attivi') return item.state === 'Attivo';
    if (layer === 'sospesi') return item.state === 'Sospeso';
    if (layer === 'bloccati') return item.state === 'Bloccato';
    if (layer === 'rischi') return item.state !== 'Attivo' || item.internalRisk >= 50;
    if (layer === 'opportunita') return item.state === 'Attivo' && Number(item.score || 0) >= 72 && Number(item.exposure || 0) >= 700000;
    if (layer === 'watchlist') return item.state !== 'Attivo' || Number(item.churn || 0) >= 24 || Number(item.overdue || 0) > 100000;
    return true;
  }), [geoData, layer]);

  const ranked = useMemo(() => [...geoData].sort((a, b) => (b.overdue + b.expectedLoss) - (a.overdue + a.expectedLoss)).slice(0, 12), [geoData]);
  const totals = useMemo(() => filtered.reduce((acc, item) => {
    acc.revenue += Number(item.revenue || 0);
    acc.exposure += Number(item.exposure || 0);
    acc.overdue += Number(item.overdue || 0);
    acc.highRisk += item.state === 'Bloccato' || item.state === 'Sospeso' ? 1 : 0;
    acc.regions.add(item.region);
    return acc;
  }, { revenue: 0, exposure: 0, overdue: 0, highRisk: 0, regions: new Set() }), [filtered]);

  if (!selected) return null;

  return <section className="enterprise-map-shell v51-leaflet-map">
    <div className="enterprise-map-header">
      <div>
        <p className="eyebrow">Geo Intelligence V51</p>
        <h2>Mappa territoriale dell’intero portafoglio clienti</h2>
        <span>La mappa visualizza tutte le {portfolioCustomers.length} anagrafiche del portafoglio, con colore per stato credito e dimensione marker proporzionale all’esposizione.</span>
      </div>
      <div className="enterprise-map-kpis selected-entity-kpis v91-geo-kpis">
        <div><strong>{filtered.length}</strong><span>Clienti visualizzati</span></div>
        <div><strong>{totals.regions.size}</strong><span>Regioni presidiate</span></div>
        <div><strong>{formatEuro(totals.exposure)}</strong><span>Esposizione filtrata</span></div>
        <div><strong>{totals.highRisk}</strong><span>Watchlist / criticità</span></div>
      </div>
    </div>

    <div className="v51-leaflet-toolbar">
      {[['all', 'Tutti i clienti'], ['attivi', 'Attivi'], ['sospesi', 'Da monitorare'], ['bloccati', 'Bloccati'], ['rischi', 'Rischi'], ['opportunita', 'Opportunità'], ['watchlist', 'Watchlist']].map(([id, label]) =>
        <button key={id} className={layer === id ? 'active' : ''} onClick={() => setLayer(id)}>{label}</button>
      )}
      <span>Selezionato: <b>{selected.name}</b></span>
    </div>

    <div className="geo-command-grid">
      <div className="geo-osm-card">
        <div className="geo-map-titlebar">
          <b>Presidio territoriale Italia · {filtered.length}/{geoData.length} clienti</b>
          <span>Hover sul marker per il tooltip. Click sul marker per selezionare il cliente e aprire la scheda operativa laterale.</span>
        </div>
        <div className="leaflet-enterprise-shell v51-osm-shell v91-full-portfolio-map">
          <MapContainer center={[43.7, 11.7]} zoom={5} minZoom={4} maxZoom={10} scrollWheelZoom zoomControl={false} className="leaflet-enterprise-map v51-main-osm-map">
            <ZoomControl position="topright" />
            <LayersControl position="topright">
              <LayersControl.BaseLayer checked name="Enterprise light map">
                <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
              </LayersControl.BaseLayer>
              <LayersControl.BaseLayer name="OpenStreetMap standard">
                <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              </LayersControl.BaseLayer>
            </LayersControl>
            {filtered.map(item => <CircleMarker key={`heat-${item.id}`} center={[item.lat, item.lng]} radius={Math.max(14, Math.min(38, ((item.overdue || 0) + (item.expectedLoss || 0)) / 9000))} pathOptions={{ color: heatColor(item), weight: 1, fillColor: heatColor(item), fillOpacity: .10, opacity: .16 }} />)}
            {filtered.map(item => <CircleMarker
              key={item.id}
              center={[item.lat, item.lng]}
              radius={exposureRadius(item, selectedId)}
              pathOptions={{ color: selectedId === item.id ? '#ffffff' : 'rgba(255,255,255,.88)', weight: selectedId === item.id ? 4 : 2, fillColor: markerColor(item), fillOpacity: .96 }}
              eventHandlers={{ click: () => setSelectedId(item.id) }}
            >
              <Tooltip direction="top" offset={[0, -10]} permanent={false} className="inteliora-map-tooltip v51-company-tooltip"><TooltipContent item={item} /></Tooltip>
            </CircleMarker>)}
          </MapContainer>
          <div className="geo-risk-legend leaflet-legend v50-legend category-legend">
            <span><b className="cat-client" />Attivo / sano</span>
            <span><b className="cat-risk" />Da monitorare</span>
            <span><b className="cat-insoluto" />Bloccato / critico</span>
            <span><b className="cat-opportunity" />Score alto</span>
            <span><b className="nd" />alone = scaduto + expected loss</span>
            <span>Dimensione marker = esposizione</span>
          </div>
        </div>
      </div>

      <aside className="geo-detail-panel v51-detail">
        <p className="eyebrow">Anagrafica & Credit Detail</p>
        <h3>{selected.name}</h3>
        <span className={`status-pill risk-${riskToneFromCustomer(selected)}`}>{selected.state} · {selected.city} · {statusLabel(selected)}</span>
        <div className="detail-metrics">
          <div><span>Regione</span><strong>{selected.region}</strong></div>
          <div><span>Settore</span><strong>{selected.segment}</strong></div>
          <div><span>Fatturato</span><strong>{formatEuro(selected.revenue)}</strong></div>
          <div><span>Esposizione</span><strong>{formatEuro(selected.exposure)}</strong></div>
          <div><span>Fido</span><strong>{formatEuro(selected.creditLimit)}</strong></div>
          <div><span>Scaduto</span><strong>{formatEuro(selected.overdue)}</strong></div>
          <div><span>A scadere</span><strong>{formatEuro(selected.dueSoon)}</strong></div>
          <div><span>Rating / score</span><strong>{selected.rating || 'N/D'} · {selected.score || 68}/100</strong></div>
          <div><span>Expected Loss</span><strong>{formatEuro(selected.expectedLoss)}</strong></div>
          <div><span>Cash Flow at Risk</span><strong>{formatEuro(selected.cashFlowAtRisk)}</strong></div>
        </div>
        <div className="ai-map-box">
          <strong>AI Territorial Insight</strong>
          <p>{selected.state === 'Bloccato' ? 'Cliente critico: bloccare nuove esposizioni, richiedere piano di rientro e revisione del fido.' : selected.state === 'Sospeso' ? 'Cliente da approfondire: attivare richiesta documentale, aggiornare score e monitorare lo scaduto.' : 'Cliente operativo: mantenere monitoraggio automatico e valutare sviluppo commerciale controllato.'}</p>
        </div>
        <div className="alert-list">{selected.alerts.map(a => <span key={a}>{a}</span>)}</div>
      </aside>
    </div>

    <div className="geo-ranking-strip">
      {ranked.map(item => <button key={item.id} className={selectedId === item.id ? 'active' : ''} onClick={() => setSelectedId(item.id)}>
        <b>{item.region}</b><span>{item.name}</span><em>{formatEuro(item.overdue)} scaduto · EL {formatEuro(item.expectedLoss)}</em>
      </button>)}
    </div>
  </section>;
}
