import { useMemo, useState } from 'react';
import { WIDGET_REGISTRY, DASHBOARD_TEMPLATES } from '../data/widgetRegistry';

const categories = ['Tutti', ...Array.from(new Set(WIDGET_REGISTRY.map(widget => widget.category)))] ;

function normalize(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export default function WidgetMarketplace({ setPage }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Tutti');
  const [selected, setSelected] = useState(WIDGET_REGISTRY[0]);

  const filteredWidgets = useMemo(() => {
    const q = normalize(query);
    return WIDGET_REGISTRY.filter(widget => {
      const categoryMatch = category === 'Tutti' || widget.category === category;
      const queryMatch = !q || normalize(`${widget.title} ${widget.category} ${widget.description} ${widget.users} ${widget.benefit}`).includes(q);
      return categoryMatch && queryMatch;
    });
  }, [query, category]);

  const installedCount = DASHBOARD_TEMPLATES.reduce((total, template) => total + template.widgets.length, 0);

  return <section className="marketplace-rc1-page">
    <header className="marketplace-hero">
      <div>
        <small>INTELIORA® ENTERPRISE 2.0 RC1</small>
        <h1>Widget Marketplace</h1>
        <p>Libreria enterprise per comporre dashboard operative, scorecard, cockpit direzionali e canvas decisionali per credito, rischio, finanza, ESG, procurement e commerciale.</p>
      </div>
      <aside>
        <strong>{WIDGET_REGISTRY.length}</strong>
        <span>widget disponibili</span>
        <b>{DASHBOARD_TEMPLATES.length} template dashboard · {installedCount} slot preconfigurati</b>
      </aside>
    </header>

    <div className="marketplace-toolbar">
      <label>
        <span>Cerca widget</span>
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Es. aging, ESG, supplier, bankability, AI..." />
      </label>
      <div className="marketplace-categories" aria-label="Categorie widget">
        {categories.map(item => <button key={item} type="button" className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}
      </div>
    </div>

    <div className="marketplace-layout">
      <div className="marketplace-results">
        {filteredWidgets.map(widget => <button key={widget.id} type="button" className={`marketplace-widget-card ${selected?.id === widget.id ? 'active' : ''}`} onClick={() => setSelected(widget)}>
          <i>{widget.icon}</i>
          <div>
            <span>{widget.category}</span>
            <strong>{widget.title}</strong>
            <p>{widget.description}</p>
            <footer><b>{widget.badge}</b><em>{widget.users}</em></footer>
          </div>
        </button>)}
        {!filteredWidgets.length && <div className="marketplace-empty">Nessun widget trovato. Prova una categoria diversa o una ricerca più ampia.</div>}
      </div>

      <aside className="marketplace-preview-panel">
        {selected && <>
          <div className="preview-top">
            <i>{selected.icon}</i>
            <div>
              <span>{selected.category}</span>
              <h2>{selected.title}</h2>
            </div>
          </div>
          <p>{selected.description}</p>
          <dl>
            <div><dt>Utente ideale</dt><dd>{selected.users}</dd></div>
            <div><dt>Dati richiesti</dt><dd>{selected.data}</dd></div>
            <div><dt>Beneficio operativo</dt><dd>{selected.benefit}</dd></div>
            <div><dt>Formato dashboard</dt><dd>{selected.defaultSize}</dd></div>
          </dl>
          <div className="preview-actions">
            <button type="button" onClick={() => setPage('executive')}>Aggiungi al cockpit</button>
            <button type="button" className="ghost" onClick={() => setPage('advisor')}>Chiedi all’AI</button>
          </div>
        </>}
      </aside>
    </div>

    <section className="dashboard-template-strip">
      <div className="section-heading-row">
        <div><small>TEMPLATE PRONTI</small><h2>Dashboard Designer Blueprint</h2></div>
        <button type="button" onClick={() => setPage('executive')}>Apri Executive Dashboard</button>
      </div>
      <div className="template-grid">
        {DASHBOARD_TEMPLATES.map(template => <article key={template.id}>
          <span>{template.audience}</span>
          <strong>{template.name}</strong>
          <p>{template.description}</p>
          <em>{template.widgets.length} widget consigliati</em>
        </article>)}
      </div>
    </section>
  </section>;
}
