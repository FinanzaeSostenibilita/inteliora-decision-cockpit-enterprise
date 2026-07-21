import { useMemo, useState } from 'react';
import Panel from '../ui/Panel';
import Badge from '../ui/Badge';
import DataTable from '../ui/DataTable';
import DonutChart from '../charts/DonutChart';
import { compactMoney } from '../../utils/format';
import { generatePaymentAging } from '../../data/paymentAging';

function toneByDays(days) {
  if (days > 180) return 'red';
  if (days > 90) return 'orange';
  if (days > 0) return 'blue';
  return 'green';
}

function toneByProbability(value) {
  if (value >= 75) return 'green';
  if (value >= 55) return 'blue';
  if (value >= 35) return 'orange';
  return 'red';
}

function toneByLegal(value) {
  if (value >= 65) return 'red';
  if (value >= 40) return 'orange';
  return 'green';
}

export default function PaymentAgingPanel({ company, compact = false }) {
  const [selected, setSelected] = useState(null);
  const aging = useMemo(() => generatePaymentAging(company), [company]);
  const criticalRows = aging.customers
    .slice()
    .sort((a, b) => (b.collectionPriority - a.collectionPriority) || (b.over180 - a.over180) || (b.maxAging - a.maxAging) || (b.overdue - a.overdue))
    .slice(0, compact ? 5 : 10);
  const selectedCustomer = selected || criticalRows[0];
  const recentInvoices = selectedCustomer?.invoices
    .filter((invoice) => invoice.status !== 'Pagata')
    .sort((a, b) => b.daysPastDue - a.daysPastDue)
    .slice(0, 7) || [];

  const kpis = [
    { label: 'Fatture 36 mesi', value: aging.totals.invoices36m, icon: '▤' },
    { label: 'Emesso 36 mesi', value: compactMoney(aging.totals.issued36m), icon: '€' },
    { label: 'A scadere', value: compactMoney(aging.totals.dueSoon), icon: '⏳' },
    { label: 'Scaduto', value: compactMoney(aging.totals.overdue), icon: '⚠' },
    { label: 'Insoluti >180 gg', value: compactMoney(aging.totals.over180), icon: '§' },
    { label: 'Clienti critici', value: aging.totals.criticalCustomers, icon: '!' }
  ];

  const advisorKpis = [
    { label: 'Probabilità recupero', value: `${aging.collectionAdvisor.recoveryProbability}%`, tone: toneByProbability(aging.collectionAdvisor.recoveryProbability) },
    { label: 'Tempo stimato incasso', value: aging.collectionAdvisor.estimatedCollectionTime, tone: 'blue' },
    { label: 'Probabilità legale', value: `${aging.collectionAdvisor.legalProbability}%`, tone: toneByLegal(aging.collectionAdvisor.legalProbability) },
    { label: 'Priorità collection', value: aging.collectionAdvisor.priorityLevel, tone: aging.collectionAdvisor.priorityTone }
  ];

  return (
    <div className="aging-section">
      <div className="aging-kpis">
        {kpis.map((kpi) => <div className="aging-kpi" key={kpi.label}><span>{kpi.icon}</span><strong>{kpi.value}</strong><em>{kpi.label}</em></div>)}
      </div>
      <div className="grid two aging-grid">
        <Panel title="Aging pagamenti clienti" subtitle="Simulazione dati interni: fatture emesse e incassi ultimi 36 mesi">
          <DataTable
            columns={[
              { key: 'name', label: 'Cliente' },
              { key: 'seniorityYears', label: 'Anzianità', render: (r) => `${r.seniorityYears} anni` },
              { key: 'profile', label: 'Profilo', render: (r) => <Badge tone={r.profile === 'Critico' ? 'red' : r.profile === 'Irregolare' ? 'orange' : 'green'}>{r.profile}</Badge> },
              { key: 'totalExposure', label: 'Aperto', render: (r) => compactMoney(r.totalExposure) },
              { key: 'overdue', label: 'Scaduto', render: (r) => compactMoney(r.overdue) },
              { key: 'maxAging', label: 'Max aging', render: (r) => <Badge tone={toneByDays(r.maxAging)}>{r.maxAging} gg</Badge> },
              { key: 'collectionStage', label: 'Strategia', render: (r) => <Badge tone={r.collectionTone}>{r.collectionStage}</Badge> }
            ]}
            rows={criticalRows}
            onRowClick={(row) => setSelected(row)}
          />
        </Panel>
        <Panel title="Bucket scaduto e decisione AI" subtitle={`Credit risk index ${aging.riskIndex}/100`}>
          <div className="aging-decision-layout">
            <DonutChart center={`${aging.riskIndex}/100`} items={aging.buckets.filter((b) => b.value > 0)} />
            <div className="decision-callout strong"><strong>Decisione consigliata</strong><span>{aging.aiDecision}</span></div>
          </div>
        </Panel>
      </div>

      <div className="collection-advisor">
        <Panel title="AI Collection Advisor™" subtitle="Motore decisionale integrato: dati ufficiali azienda + aging pagamenti interni + probabilità di recupero">
          <div className="advisor-hero">
            <div className="advisor-score">
              <span>Collection Score</span>
              <strong>{aging.collectionAdvisor.collectionScore}/100</strong>
              <em>{aging.collectionAdvisor.portfolioReading}</em>
            </div>
            <div className="advisor-kpi-grid">
              {advisorKpis.map((item) => <div className={`advisor-kpi ${item.tone}`} key={item.label}><strong>{item.value}</strong><span>{item.label}</span></div>)}
            </div>
            <div className="advisor-strategy">
              <strong>Strategia suggerita</strong>
              <p>{aging.collectionAdvisor.strategy}</p>
            </div>
          </div>
          <div className="advisor-actions">
            {aging.collectionAdvisor.actions.map((action) => <div key={action.title} className="advisor-action-card"><strong>{action.title}</strong><span>{action.text}</span></div>)}
          </div>
        </Panel>
      </div>

      {!compact && <div className="grid two aging-grid"><Panel title={`Dettaglio fatture aperte - ${selectedCustomer?.name || ''}`} subtitle="Priorità su scaduti, insoluti e prossime scadenze"><DataTable columns={[{ key: 'issueDate', label: 'Emissione' }, { key: 'dueDate', label: 'Scadenza' }, { key: 'amount', label: 'Importo', render: (r) => compactMoney(r.amount) }, { key: 'bucket', label: 'Aging', render: (r) => <Badge tone={toneByDays(r.daysPastDue)}>{r.bucket}</Badge> }, { key: 'status', label: 'Stato' }]} rows={recentInvoices} /></Panel><Panel title={`Piano AI cliente - ${selectedCustomer?.name || ''}`} subtitle="Decisione operativa per CEO, CFO e Credit Manager"><div className="selected-advisor"><div><span>Probabilità recupero</span><strong>{selectedCustomer?.recoveryProbability}%</strong></div><div><span>Tempo stimato incasso</span><strong>{selectedCustomer?.estimatedRecoveryDays} gg</strong></div><div><span>Probabilità azione legale</span><strong>{selectedCustomer?.legalProbability}%</strong></div></div><ul className="decision-list"><li><strong>Azione primaria:</strong> {selectedCustomer?.nextBestAction}</li><li><strong>Lettura integrata:</strong> {selectedCustomer?.integratedReading}</li><li><strong>Regola automatica:</strong> oltre 180 giorni, la piattaforma propone escalation stragiudiziale immediata e valutazione giudiziale se non viene formalizzato un piano di rientro.</li><li><strong>Governance:</strong> aggiornare plafond, termini di pagamento e watchlist commerciale in base al comportamento effettivo.</li></ul></Panel></div>}
    </div>
  );
}
