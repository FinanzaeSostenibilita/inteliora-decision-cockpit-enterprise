import React, { memo, useCallback, useMemo, useState } from 'react';
import {
  customerEnterpriseDataset,
  customerEnterpriseSummary,
  customerStatusMeta,
  customerMatrixQuadrants,
  formatCustomerCurrency,
  getCustomerStatusMeta,
  getCustomerMatrixPosition,
} from '../../data/customerEnterpriseDataset';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const toNumber = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const safeArray = (value) => (Array.isArray(value) ? value : []);

const safeAgeing = (customer = {}) => ({
  days30: toNumber(customer.ageing?.days30 ?? customer.days30, 0),
  days60: toNumber(customer.ageing?.days60 ?? customer.days60, 0),
  days90: toNumber(customer.ageing?.days90 ?? customer.days90, 0),
});

const safeText = (value, fallback = 'Non disponibile') => value ?? fallback;

export const StatusDot = memo(function StatusDot({ status, label = true }) {
  const meta = getCustomerStatusMeta(status);
  return (
    <span className="customer-status-dot-wrap">
      <span className="customer-status-dot" style={{ background: meta.color }} />
      {label && <span>{meta.label}</span>}
    </span>
  );
});

const MiniMetric = memo(function MiniMetric({ label, value, tone }) {
  return (
    <div className={`customer-mini-metric ${tone ? `is-${tone}` : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
});

export const CustomerKpiStrip = memo(function CustomerKpiStrip() {
  const summary = customerEnterpriseSummary ?? {};

  return (
    <section className="customer-kpi-strip">
      <MiniMetric label="Clienti" value={toNumber(summary.totalCustomers, 0)} />
      <MiniMetric label="Healthy" value={toNumber(summary.healthy, 0)} tone="healthy" />
      <MiniMetric label="Watch" value={toNumber(summary.watch, 0)} tone="watch" />
      <MiniMetric label="Critical" value={toNumber(summary.critical, 0)} tone="critical" />
      <MiniMetric label="Blocked" value={toNumber(summary.blocked, 0)} tone="blocked" />
      <MiniMetric label="Score medio" value={`${toNumber(summary.averageScore, 0)}/100`} />
      <MiniMetric label="DSO medio" value={`${toNumber(summary.averageDso, 0)} gg`} />
      <MiniMetric label="Esposizione" value={formatCustomerCurrency(toNumber(summary.totalExposure, 0))} />
    </section>
  );
});

function resolveAntiOverlap(customers) {
  const placed = [];

  return safeArray(customers).map((customer, index) => {
    const base = getCustomerMatrixPosition(customer);
    let x = clamp(toNumber(base?.x, 50), 6, 94);
    let y = clamp(toNumber(base?.y, 50), 6, 94);

    for (let attempt = 0; attempt < 18; attempt += 1) {
      const overlap = placed.some((item) => Math.hypot(item.x - x, item.y - y) < 4.6);
      if (!overlap) break;

      const angle = (index * 41 + attempt * 67) * (Math.PI / 180);
      x = clamp(toNumber(base?.x, 50) + Math.cos(angle) * (2.3 + attempt * 0.56), 6, 94);
      y = clamp(toNumber(base?.y, 50) + Math.sin(angle) * (2.3 + attempt * 0.56), 6, 94);
    }

    placed.push({ x, y });
    return { ...customer, matrixX: x, matrixY: y };
  });
}

export const CustomerMatrix = memo(function CustomerMatrix({
  customers = customerEnterpriseDataset,
  selectedCustomerId,
  onSelectCustomer,
}) {
  const [hovered, setHovered] = useState(null);

  const plottedCustomers = useMemo(() => resolveAntiOverlap(customers), [customers]);
  const selectCustomer = useCallback((customer) => onSelectCustomer?.(customer), [onSelectCustomer]);

  return (
    <section className="customer-widget customer-matrix-widget">
      <div className="customer-widget-header">
        <div>
          <p className="eyebrow">Customer Value Matrix</p>
          <h3>Matrice valore-rischio clienti</h3>
        </div>

        <div className="customer-matrix-legend">
          {Object.entries(customerStatusMeta ?? {}).map(([key, meta]) => (
            <span key={key}>
              <i style={{ background: meta.color }} />
              {meta.label}
            </span>
          ))}
        </div>
      </div>

      <div className="customer-matrix-stage">
        <div className="matrix-axis matrix-axis-x">Potenziale commerciale</div>
        <div className="matrix-axis matrix-axis-y">Rischio cliente</div>

        {safeArray(customerMatrixQuadrants).map((quadrant, index) => (
          <div key={quadrant.id ?? index} className={`matrix-quadrant matrix-quadrant-${index + 1}`}>
            <strong>{quadrant.title}</strong>
            <span>{quadrant.subtitle}</span>
          </div>
        ))}

        <div className="matrix-cross matrix-cross-v" />
        <div className="matrix-cross matrix-cross-h" />

        {plottedCustomers.map((customer) => {
          const meta = getCustomerStatusMeta(customer.status);
          const selected = selectedCustomerId === customer.id;
          const exposure = toNumber(customer.exposure, 0);
          const size = clamp(8 + exposure / 170000, 11, 24);

          return (
            <button
              key={customer.id}
              type="button"
              className={`customer-bubble ${selected ? 'is-selected' : ''}`}
              style={{
                left: `${toNumber(customer.matrixX, 50)}%`,
                top: `${toNumber(customer.matrixY, 50)}%`,
                width: size,
                height: size,
                background: meta.color,
              }}
              onClick={() => selectCustomer(customer)}
              onMouseEnter={() => setHovered(customer)}
              onMouseLeave={() => setHovered(null)}
              aria-label={`Apri Customer 360 ${safeText(customer.name, 'Cliente')}`}
            />
          );
        })}

        {hovered && (
          <div
            className="customer-matrix-tooltip"
            style={{
              left: `${clamp(toNumber(hovered.matrixX, 50) + 2, 8, 74)}%`,
              top: `${clamp(toNumber(hovered.matrixY, 50) - 8, 8, 82)}%`,
            }}
          >
            <strong>{safeText(hovered.name, 'Cliente')}</strong>
            <span>
              <StatusDot status={hovered.status} /> · Score {toNumber(hovered.score, 0)}/100
            </span>
            <span>
              DSO {toNumber(hovered.dso, 0)} gg · Rischio {toNumber(hovered.risk, 0)}/100
            </span>
            <span>{formatCustomerCurrency(toNumber(hovered.exposure, 0))} esposizione</span>
          </div>
        )}
      </div>
    </section>
  );
});

export const CustomerCard360 = memo(function CustomerCard360({ customer }) {
  if (!customer) {
    return (
      <section className="customer-widget customer-card-360 empty">
        <p className="eyebrow">Customer 360</p>
        <h3>Seleziona un cliente</h3>
        <p>Clicca una bolla per aprire score, rischio, DSO, ageing, insight AI e azioni operative.</p>
      </section>
    );
  }

  const ageing = safeAgeing(customer);
  const timeline = safeArray(customer.timeline);
  const actions = safeArray(customer.actions);
  const meta = getCustomerStatusMeta(customer.status);

  const score = toNumber(customer.score, 0);
  const risk = toNumber(customer.risk, 0);
  const dso = toNumber(customer.dso, 0);
  const exposure = toNumber(customer.exposure, 0);
  const margin = toNumber(customer.margin, 0);

  return (
    <section className="customer-widget customer-card-360">
      <div className="customer-widget-header">
        <div>
          <p className="eyebrow">Customer 360</p>
          <h3>{safeText(customer.name, 'Cliente')}</h3>
          <span className="customer-subtitle">
            {safeText(customer.sector, 'Settore demo')} · {safeText(customer.territory, 'Italia')} · Owner{' '}
            {safeText(customer.owner, 'N/D')}
          </span>
        </div>

        <StatusDot status={customer.status} />
      </div>

      <div className="customer-card-grid">
        <MiniMetric label="Score" value={`${score}/100`} />
        <MiniMetric label="Rischio" value={`${risk}/100`} tone={risk > 65 ? 'critical' : 'watch'} />
        <MiniMetric label="DSO" value={`${dso} gg`} />
        <MiniMetric
          label="Ageing 90+"
          value={`${ageing.days90}%`}
          tone={ageing.days90 > 20 ? 'critical' : 'watch'}
        />
        <MiniMetric label="Esposizione" value={formatCustomerCurrency(exposure)} />
        <MiniMetric label="Margine" value={`${margin}%`} />
      </div>

      <div className="customer-ai-box" style={{ borderColor: meta.color }}>
        <strong>AI Insight</strong>
        <p>{safeText(customer.aiInsight, 'Nessun insight AI disponibile per questo cliente.')}</p>
      </div>

      <div className="customer-card-columns">
        <div>
          <h4>Timeline</h4>
          <ul className="customer-timeline">
            {timeline.length > 0 ? (
              timeline.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)
            ) : (
              <li>Nessun evento recente disponibile.</li>
            )}
          </ul>
        </div>

        <div>
          <h4>Azioni operative</h4>
          <div className="customer-actions">
            {actions.length > 0 ? (
              actions.map((action, index) => (
                <button key={`${action}-${index}`} type="button">
                  {action}
                </button>
              ))
            ) : (
              <button type="button">Nessuna azione disponibile</button>
            )}
          </div>
        </div>
      </div>

      <div className="customer-links-row">
        <span>Digital Twin: {safeText(customer.digitalTwin)}</span>
        <span>Scorecard: {safeText(customer.scorecard)}</span>
      </div>
    </section>
  );
});

export const DsoTrendChart = memo(function DsoTrendChart({ customer }) {
  const [hoverIndex, setHoverIndex] = useState(null);

  const data = safeArray(customer?.dsoTrend).map((value) => toNumber(value, 0));
  const width = 520;
  const height = 180;
  const padding = 28;

  const benchmarkDso = toNumber(customer?.benchmarkDso, 0);
  const dsoTarget = toNumber(customer?.dsoTarget, 0);

  const maxValue = Math.max(...data, benchmarkDso, dsoTarget, 100);
  const minValue = Math.min(...data, benchmarkDso, dsoTarget, 30);

  const yForValue = useCallback(
    (value) => height - padding - ((toNumber(value, 0) - minValue) / Math.max(1, maxValue - minValue)) * (height - padding * 2),
    [maxValue, minValue]
  );

  const points = useMemo(
    () =>
      data.map((value, index) => ({
        value,
        index,
        x: padding + (index / Math.max(1, data.length - 1)) * (width - padding * 2),
        y: yForValue(value),
      })),
    [data, yForValue]
  );

  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');

  return (
    <section className="customer-widget dso-trend-widget">
      <div className="customer-widget-header">
        <div>
          <p className="eyebrow">DSO Trend</p>
          <h3>{customer ? safeText(customer.name, 'Cliente') : 'Trend incassi cliente'}</h3>
        </div>
        {customer && <StatusDot status={customer.status} />}
      </div>

      {!customer ? (
        <p className="customer-muted">Seleziona un cliente per visualizzare trend DSO, target e benchmark.</p>
      ) : (
        <div className="dso-chart-wrap">
          <svg viewBox={`0 0 ${width} ${height}`} role="img">
            <line
              x1={padding}
              x2={width - padding}
              y1={yForValue(benchmarkDso)}
              y2={yForValue(benchmarkDso)}
              className="dso-benchmark-line"
            />
            <line
              x1={padding}
              x2={width - padding}
              y1={yForValue(dsoTarget)}
              y2={yForValue(dsoTarget)}
              className="dso-target-line"
            />
            {path && <path d={path} className="dso-trend-line" />}
            {points.map((point) => (
              <circle
                key={point.index}
                cx={point.x}
                cy={point.y}
                r={hoverIndex === point.index ? 6 : 4}
                className="dso-trend-point"
                onMouseEnter={() => setHoverIndex(point.index)}
                onMouseLeave={() => setHoverIndex(null)}
              />
            ))}
          </svg>

          <div className="dso-chart-legend">
            <span>Trend DSO</span>
            <span>Target {dsoTarget} gg</span>
            <span>Benchmark {benchmarkDso} gg</span>
          </div>

          {hoverIndex !== null && points[hoverIndex] && (
            <div
              className="dso-tooltip"
              style={{
                left: `${(points[hoverIndex].x / width) * 100}%`,
                top: `${(points[hoverIndex].y / height) * 100}%`,
              }}
            >
              Mese {hoverIndex + 1}: {points[hoverIndex].value} giorni
            </div>
          )}
        </div>
      )}
    </section>
  );
});

export const CrossSellingAiTable = memo(function CrossSellingAiTable({
  customers = customerEnterpriseDataset,
  onSelectCustomer,
}) {
  const rows = useMemo(
    () =>
      [...safeArray(customers)]
        .sort((a, b) => toNumber(b.potential, 0) + toNumber(b.score, 0) - (toNumber(a.potential, 0) + toNumber(a.score, 0)))
        .slice(0, 12),
    [customers]
  );

  return (
    <section className="customer-widget cross-selling-widget">
      <div className="customer-widget-header">
        <div>
          <p className="eyebrow">Cross Selling AI</p>
          <h3>Opportunità commerciali prioritarie</h3>
        </div>
      </div>

      <div className="customer-table-shell">
        <table className="customer-cross-table">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Status</th>
              <th>Score</th>
              <th>Potenziale</th>
              <th>AI Priority</th>
              <th>Next best action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((customer) => {
              const crossSelling = safeArray(customer.crossSelling);
              return (
                <tr key={customer.id} onClick={() => onSelectCustomer?.(customer)}>
                  <td>
                    <strong>{safeText(customer.name, 'Cliente')}</strong>
                    <span>
                      {safeText(customer.sector, 'Settore demo')} · {safeText(customer.territory, 'Italia')}
                    </span>
                  </td>
                  <td>
                    <StatusDot status={customer.status} />
                  </td>
                  <td>{toNumber(customer.score, 0)}/100</td>
                  <td>{toNumber(customer.potential, 0)}/100</td>
                  <td>{safeText(customer.aiPriority, 'Media')}</td>
                  <td>{crossSelling[0] ?? 'Analisi opportunità commerciale'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
});

export const CustomerPortfolioAlerts = memo(function CustomerPortfolioAlerts({
  customers = customerEnterpriseDataset,
  onSelectCustomer,
}) {
  const alerts = useMemo(
    () =>
      safeArray(customers)
        .filter((customer) => customer.status === 'Critical' || customer.status === 'Blocked')
        .sort((a, b) => toNumber(b.risk, 0) - toNumber(a.risk, 0))
        .slice(0, 6),
    [customers]
  );

  return (
    <section className="customer-widget customer-alerts-widget">
      <div className="customer-widget-header">
        <div>
          <p className="eyebrow">Early Warning</p>
          <h3>Clienti critici da presidiare</h3>
        </div>
      </div>

      <div className="customer-alert-list">
        {alerts.map((customer) => {
          const ageing = safeAgeing(customer);

          return (
            <button key={customer.id} type="button" onClick={() => onSelectCustomer?.(customer)}>
              <span>
                <StatusDot status={customer.status} />
                <strong>{safeText(customer.name, 'Cliente')}</strong>
              </span>
              <em>
                DSO {toNumber(customer.dso, 0)} gg · Ageing 90+ {ageing.days90}%
              </em>
            </button>
          );
        })}
      </div>
    </section>
  );
});

export default {
  CustomerKpiStrip,
  CustomerMatrix,
  CustomerCard360,
  DsoTrendChart,
  CrossSellingAiTable,
  CustomerPortfolioAlerts,
};