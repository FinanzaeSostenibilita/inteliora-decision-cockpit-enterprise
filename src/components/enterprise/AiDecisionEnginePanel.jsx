import { memo } from 'react';
import Panel from '../ui/Panel';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Icon from '../ui/Icon';

const agentMeta = {
  'Credit Agent': {
    icon: 'shield',
    tone: 'blue',
    kpi: '6',
    label: 'Controparti prioritarie'
  },
  'CFO Agent': {
    icon: 'bank',
    tone: 'gold',
    kpi: '59/100',
    label: 'Bankability media'
  },
  'Commercial Agent': {
    icon: 'chart',
    tone: 'green',
    kpi: '€ 6,44 M',
    label: 'Pipeline AI'
  },
  'ESG Agent': {
    icon: 'shield',
    tone: 'emerald',
    kpi: '70/100',
    label: 'Score ESG'
  },
  'Supplier Agent': {
    icon: 'table',
    tone: 'violet',
    kpi: '0',
    label: 'Fornitori osservati'
  }
};

function formatStatus(status) {
  const normalized = String(status || '').toLowerCase();
  if (normalized.includes('monitor')) return 'MONITOR';
  if (normalized.includes('alert')) return 'ALERT';
  return 'ACTIVE';
}

function AiDecisionEnginePanel({ decisionEngine, setPage }) {
  const engine = decisionEngine || { alerts: [], recommendations: [], agents: [] };

  return <div className="m4-decision-grid">
    <Panel title="AI Action Center" subtitle="Priorità operative generate dal modello decisionale unificato">
      <div className="m4-alert-strip">
        {engine.alerts.map(alert => <div key={alert.label} className={`m4-alert-card ${alert.tone}`}>
          <span>{alert.label}</span>
          <strong>{alert.value}</strong>
        </div>)}
      </div>
      <div className="m4-recommendations">
        {engine.recommendations.map(item => <article key={item.id} className="m4-recommendation-card">
          <div><Badge tone={item.priority === 'Alta' ? 'danger' : item.priority === 'Media' ? 'warning' : 'success'}>{item.priority}</Badge><small>{item.owner}</small></div>
          <h3>{item.title}</h3>
          <p>{item.description}</p>
          <Button size="sm" onClick={() => setPage(item.targetPage)}>{item.action}</Button>
        </article>)}
      </div>
    </Panel>

    <Panel title="AI Agents" subtitle="Agenti specializzati per credito, CFO, commerciale, ESG e supply chain">
      <div className="m4-agent-compact-grid" aria-label="AI Decision Agents">
        {engine.agents.map(agent => {
          const meta = agentMeta[agent.name] || { icon: 'ai', tone: 'blue', kpi: agent.insight, label: 'Insight agente' };
          const status = formatStatus(agent.status);
          return <button
            key={agent.name}
            type="button"
            onClick={() => setPage(agent.targetPage)}
            className={`m4-agent-tile ${meta.tone} ${status.toLowerCase()}`}
            aria-label={`${agent.name}: ${meta.label} ${meta.kpi}`}
          >
            <span className="m4-agent-icon"><Icon name={meta.icon} size={18} /></span>
            <span className="m4-agent-copy">
              <strong>{agent.name}</strong>
              <b>{meta.kpi}</b>
              <small>{meta.label}</small>
            </span>
            <em className="m4-agent-status"><i />{status}</em>
          </button>;
        })}
      </div>
    </Panel>
  </div>;
}

export default memo(AiDecisionEnginePanel);
