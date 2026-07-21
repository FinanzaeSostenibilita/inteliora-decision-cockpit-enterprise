import { useMemo } from 'react';
import Panel from '../ui/Panel';
import Badge from '../ui/Badge';
import { compactMoney } from '../../utils/format';

function Stat({ label, value, caption }) {
  return <div className="unified-model-stat">
    <span>{label}</span>
    <strong>{value}</strong>
    <small>{caption}</small>
  </div>;
}

export default function UnifiedBusinessModelPanel({ businessModel, setPage }) {
  const model = businessModel;
  const rows = useMemo(() => [
    ['Executive', 'executive', `${model.modules.executive.entities} entità`, `Score medio ${model.modules.executive.avgScore}/100`],
    ['Credit', 'credit', `${compactMoney(model.modules.credit.exposure)} esposizione`, `${model.modules.credit.watchlist} watchlist`],
    ['Customer', 'customer', `${model.modules.customer.opportunities} opportunità`, `Retention ${model.modules.customer.retention}%`],
    ['Finance', 'financial', `${model.modules.finance.privateDebtReady} ready`, `Bankability ${model.modules.finance.bankability}/100`],
    ['ESG', 'esg', `${model.modules.esg.avgEsg}/100 ESG`, `${model.modules.esg.esgGap} gap`],
    ['Geo', 'geo', `${model.modules.geo.regions} regioni`, `${model.modules.geo.cities} città`]
  ], [model]);

  return <Panel title="Unified Business Model" right={<Badge tone="purple">Milestone 3</Badge>}>
    <div className="unified-model-panel">
      <div className="unified-model-summary">
        <Stat label="Ricavi integrati" value={compactMoney(model.modules.executive.revenue)} caption="Executive, CFO, Credit e Customer" />
        <Stat label="Esposizione credito" value={compactMoney(model.modules.credit.exposure)} caption="calcolata da fidi, score e rischio" />
        <Stat label="AI recommendations" value={model.modules.ai.recommendations} caption="azioni da rischio, opportunità e finanza" />
        <Stat label="Copertura dati" value="8 moduli" caption="un solo modello dati condiviso" />
      </div>
      <div className="unified-model-modules">
        {rows.map(([label, page, value, caption]) => <button key={label} type="button" onClick={() => setPage?.(page)}>
          <b>{label}</b>
          <span>{value}</span>
          <small>{caption}</small>
        </button>)}
      </div>
    </div>
  </Panel>;
}
