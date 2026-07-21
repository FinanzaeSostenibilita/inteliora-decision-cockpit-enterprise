import { memo } from 'react';
import styles from './EnterpriseAiAgents.module.css';

const icons = {
  credit: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.4 5.4 6v5.6c0 4.2 2.8 7.9 6.6 9.1 3.8-1.2 6.6-4.9 6.6-9.1V6L12 3.4Z" />
      <path d="m9.2 12.1 1.9 1.9 4.2-4.4" />
    </svg>
  ),
  cfo: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 19.5h16" />
      <path d="M6.5 16.5V10" />
      <path d="M12 16.5V6.5" />
      <path d="M17.5 16.5v-8" />
      <path d="M5.5 7.5h13" />
    </svg>
  ),
  commercial: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 17.5 9.1 12l3.6 3.2L20 7.5" />
      <path d="M15.6 7.5H20V12" />
    </svg>
  ),
  esg: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5.1 13.1c5.8.1 10.1-2.8 12.9-8.1 1.2 6.8-1.8 12.1-7.3 13.2-2.8.5-5-.8-5.6-3.1-.2-.7-.1-1.4 0-2Z" />
      <path d="M5.2 18.8c2.7-4.3 5.8-7 10.2-9.2" />
    </svg>
  ),
  supplier: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 18.5h15" />
      <path d="M5.5 18.5v-8l4.5 2.4v-2.4l4.5 2.4V8h4v10.5" />
      <path d="M8 15.8h1.8" />
      <path d="M12.3 15.8h1.8" />
      <path d="M16.6 15.8h1.3" />
    </svg>
  ),
};

const roleByType = {
  credit: 'Risk control',
  cfo: 'Finance cockpit',
  commercial: 'Revenue intelligence',
  esg: 'Sustainability',
  supplier: 'Supply chain',
};

function getType(name = '') {
  const value = String(name).toLowerCase();
  if (value.includes('credit')) return 'credit';
  if (value.includes('cfo')) return 'cfo';
  if (value.includes('commercial')) return 'commercial';
  if (value.includes('esg')) return 'esg';
  if (value.includes('supplier')) return 'supplier';
  return 'credit';
}

function normalizeStatus(status = '') {
  const value = String(status).toLowerCase();
  if (value.includes('monitor')) return { label: 'Monitor', className: styles.monitor };
  if (value.includes('alert')) return { label: 'Alert', className: styles.alert };
  return { label: 'Active', className: styles.active };
}

function normalizeAgent(agent = {}) {
  const type = getType(agent.name);
  const insight = String(agent.insight || '');

  if (type === 'credit') {
    return { ...agent, type, metric: insight.replace('controparti in priorità', '').trim() || '6', label: 'Controparti prioritarie' };
  }

  if (type === 'cfo') {
    return { ...agent, type, metric: insight.replace('Bankability media', '').trim() || '59/100', label: 'Bankability score' };
  }

  if (type === 'commercial') {
    return { ...agent, type, metric: insight.replace('Pipeline AI', '').trim() || '€ 6,44 M', label: 'Pipeline AI' };
  }

  if (type === 'esg') {
    return { ...agent, type, metric: insight.replace('Score ESG', '').trim() || '70/100', label: 'ESG score' };
  }

  return { ...agent, type, metric: insight.replace('fornitori sotto osservazione', '').trim() || '0', label: 'Fornitori osservati' };
}

function AgentCard({ agent, setPage }) {
  const normalized = normalizeAgent(agent);
  const status = normalizeStatus(normalized.status);
  const isSupplier = normalized.type === 'supplier';

  return (
    <button
      type="button"
      className={`${styles.card} ${isSupplier ? styles.fullWidth : ''}`}
      onClick={() => setPage?.(normalized.targetPage)}
      aria-label={`Apri ${normalized.name}`}
    >
      <div className={styles.cardTop}>
        <span className={styles.iconBox}>{icons[normalized.type]}</span>
        <div>
          <h3 className={styles.cardTitle}>{normalized.name}</h3>
          <span className={styles.cardRole}>{roleByType[normalized.type]}</span>
        </div>
      </div>

      <div>
        <p className={styles.metric}>{normalized.metric}</p>
        <p className={styles.label}>{normalized.label}</p>
      </div>

      <div className={styles.footer}>
        <span className={`${styles.status} ${status.className}`}>{status.label}</span>
        <span className={styles.arrow} aria-hidden="true">›</span>
      </div>
    </button>
  );
}

function EnterpriseAiAgents({ agents = [], setPage }) {
  const list = Array.isArray(agents) ? agents : [];
  const onlineAgents = list.filter(agent => !String(agent.status || '').toLowerCase().includes('offline')).length;

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div>
          <p className={styles.kicker}>AI Decision Layer</p>
          <h2 className={styles.title}>Enterprise AI Agents</h2>
          <p className={styles.subtitle}>Agenti verticali per credito, CFO, commerciale, ESG e supply chain.</p>
        </div>
        <span className={styles.onlineBadge}>
          <span className={styles.onlineDot} aria-hidden="true" />
          {onlineAgents}/{list.length || 5} online
        </span>
      </div>

      <div className={styles.grid}>
        {list.map(agent => <AgentCard key={agent.name} agent={agent} setPage={setPage} />)}
      </div>
    </div>
  );
}

export default memo(EnterpriseAiAgents);
